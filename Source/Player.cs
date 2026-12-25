using System;
using System.Diagnostics;
using System.IO;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

sealed class Player: Form {
    const string dll="libmpv-2.dll";
    [DllImport(dll)] static extern IntPtr mpv_create();
    [DllImport(dll)] static extern int mpv_initialize(IntPtr p);
    [DllImport(dll)] static extern int mpv_set_option_string(IntPtr p,string name,string value);
    [DllImport(dll)] static extern int mpv_set_property_string(IntPtr p,string name,string value);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)]
    static extern bool EnumDisplayDevices(string device,int index,IntPtr display,uint flags);
    static string Nvidia(){
        IntPtr buffer=Marshal.AllocHGlobal(840);
        try{
            for(int i=0;i<32;i++){
                Marshal.WriteInt32(buffer,840);
                if(!EnumDisplayDevices(null,i,buffer,0))break;
                string name=Marshal.PtrToStringUni(IntPtr.Add(buffer,68));
                if(name.StartsWith("NVIDIA GeForce",StringComparison.OrdinalIgnoreCase))return name;
            }
        }finally{Marshal.FreeHGlobal(buffer);}
        return null;
    }
    [DllImport(dll)] static extern int mpv_command(IntPtr p,IntPtr[] args);
    [DllImport(dll)] static extern IntPtr mpv_wait_event(IntPtr p,double timeout);
    [DllImport(dll)] static extern IntPtr mpv_get_property_string(IntPtr p,string name);
    [DllImport(dll)] static extern void mpv_free(IntPtr s);
    [DllImport(dll)] static extern void mpv_terminate_destroy(IntPtr p);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    readonly Timer tick=new Timer { Interval=20 };
    readonly Stopwatch clock=new Stopwatch();
    public IntPtr target;
    public int result;
    public bool test,skipTest;
    bool started,closing,armed;
    long next, loadingDeadline, shownAt;
    // No keyboard hook. Abort a late overlay if another user action took place.
    [StructLayout(LayoutKind.Sequential)]
    struct InputStamp { public uint size, time; }
    [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref InputStamp stamp);
    static uint LastAction(){
        InputStamp stamp=new InputStamp{size=8};
        return GetLastInputInfo(ref stamp)?stamp.time:0;
    }
    uint firstAction;
    bool YieldIfLate(long ms){
        return !test && ms>3200 && firstAction!=0 && firstAction!=LastAction();
    }
    readonly CodexMeter meter=new CodexMeter();
    IntPtr ctx;
    readonly Rotation clip;
    public Player(Rectangle rect, Rotation selection){
        clip=selection;
        Text="鸣潮 · 单击或按 Esc 跳过";
        AutoScaleMode=AutoScaleMode.None;
        StartPosition=FormStartPosition.Manual;FormBorderStyle=FormBorderStyle.None;
        ShowInTaskbar=false;MaximizeBox=false;MinimizeBox=false;
        BackColor=Color.FromArgb(2,8,18);
        Bounds=new Rectangle(-12400,-9400,rect.Width,rect.Height);
        tick.Tick+=(s,e)=>{try{Poll();}catch(Exception ex){if(test)Console.WriteLine(ex);Finish(4);}};
    }
    protected override bool ShowWithoutActivation {get{return true;}}
    void Option(string name,string value){
        int ret=mpv_set_option_string(ctx,name,value);
        if(ret<0)throw new Exception(name+" "+value+" "+ret);
    }
    string Read(string name){
        IntPtr s=mpv_get_property_string(ctx,name);
        if(s==IntPtr.Zero)return "-";
        try{return Marshal.PtrToStringAnsi(s);}finally{mpv_free(s);}
    }
    static IntPtr Utf8(string s) {
        var bytes=Encoding.UTF8.GetBytes(s+"\0");
        IntPtr data=Marshal.AllocHGlobal(bytes.Length);
        Marshal.Copy(bytes,0,data,bytes.Length);
        return data;
    }
    protected override void OnShown(EventArgs e){
        base.OnShown(e);firstAction=LastAction();clock.Start();
        try{
            string file=clip.FileName;
            if(test)Console.WriteLine(Path.GetFileName(file));
            if(!File.Exists(file))throw new FileNotFoundException(file);
            ctx=mpv_create();if(ctx==IntPtr.Zero)throw new Exception("mpv_create");
            Option("wid",unchecked((uint)Handle.ToInt64()).ToString());
            Option("config","no");Option("load-scripts","no");Option("ytdl","no");
            Option("audio","auto");Option("pause","yes");Option("volume",clip.IsRendered?"65":clip.Id=="iuno"?"48":"87");
            if(test)Option("mute","yes");
            Option("sub-auto","no");Option("audio-file-auto",clip.IsScan||clip.IsRendered?"no":"exact");
            Option("osc","no");Option("osd-level","0");Option("input-default-bindings","no");
            Option("input-vo-keyboard","no");Option("input-cursor","no");
            Option("vo","gpu");Option("gpu-api","d3d11");
            string card=Nvidia();if(card!=null)Option("d3d11-adapter",card);if(test)Console.WriteLine("adapter="+(card??"system"));
            Option("hwdec","d3d11va,auto-safe");
            // The local renders are seekable fast-start MP4s with H.264 and AAC.
            if(clip.IsRendered){
                Option("demuxer","lavf");
                Option("demuxer-lavf-format","mov");
                Option("gpu-context","d3d11");
                Option("demuxer-readahead-secs","0.75");
                Option("cache","no");
                Option("demuxer-lavf-analyzeduration","0.12");
                Option("vd-lavc-threads","3");
            }
            Option("scale","lanczos");Option("scale-blur","0.94");Option("scale-antiring","0.85");
            Option("cscale",clip.Upscale?"bicubic_fast":"bilinear");Option("cscale-antiring","0.70");
            Option("dscale",clip.Upscale?"mitchell":"bilinear");
            if(clip.Upscale)Option("sharpen","0.34");
            Option("keepaspect","yes");Option("background-color","#020812");
            if(mpv_initialize(ctx)<0)throw new Exception("mpv_initialize");
            var args=new IntPtr[]{Utf8("loadfile"),Utf8(file),IntPtr.Zero};
            try{if(mpv_command(ctx,args)<0)throw new Exception("loadfile");}
            finally{Marshal.FreeHGlobal(args[0]);Marshal.FreeHGlobal(args[1]);}
            // Opening Codex and linking libmpv are outside the file-open budget.
            loadingDeadline=Math.Min(15000L,clock.ElapsedMilliseconds+6500);
            if(test) Console.WriteLine("load requested {0}ms",clock.ElapsedMilliseconds);
            tick.Start();
        }catch(Exception ex){if(test)Console.WriteLine(ex);Finish(3);}
    }
    protected override bool ProcessCmdKey(ref Message m,Keys key){
        if(key==Keys.Escape||key==Keys.Space||key==Keys.Enter){Finish(0);return true;}
        return base.ProcessCmdKey(ref m,key);
    }
    protected override void OnMouseUp(MouseEventArgs e){if(started)Finish(0);}
    protected override void WndProc(ref Message m){
        if(m.Msg==0x210 && (m.WParam.ToInt64()&0xffff)==0x201 && armed && !closing)
            BeginInvoke((Action)(()=>Finish(0)));
        base.WndProc(ref m);
    }
    void Finish(int code){
        if(closing)return;
        closing=true;tick.Stop();result=code;
        if(test)Console.WriteLine("end ms={0} started={1} exit={2}",clock.ElapsedMilliseconds,started,code);
        bool restore=!test&&Native.Foreground()==Handle&&Native.Usable(target);
        if(ctx!=IntPtr.Zero)mpv_set_property_string(ctx,"mute","yes");
        Hide();
        if(restore)Native.Activate(target);
        Close();
    }
    protected override void OnFormClosed(FormClosedEventArgs e){
        closing=true;tick.Stop();tick.Dispose();
        if(ctx!=IntPtr.Zero){mpv_terminate_destroy(ctx);ctx=IntPtr.Zero;}
        base.OnFormClosed(e);
    }
    void Poll(){
        long ms=clock.ElapsedMilliseconds;
        if(closing)return;
        if(!started && YieldIfLate(ms)){Finish(0);return;}
        for(int i=0;i<32;i++){
            IntPtr ev=mpv_wait_event(ctx,0);
            int type=Marshal.ReadInt32(ev);
            if(type==0)break;
            if(type==7 || type==1){
                int reason=type==7?Marshal.ReadInt32(Marshal.ReadIntPtr(ev,16)):-1;
                if(test)Console.WriteLine("EOF reason="+reason);
                Finish(started&&reason==0?0:6);return;
            }
            if(type==8 && !started){ // MPV_EVENT_FILE_LOADED: decoder is opening
                loadingDeadline=Math.Min(15000L,ms+6500);
                if(test)Console.WriteLine("file ready {0}ms",ms);
            }
            if(type==21 && !started){
                if(YieldIfLate(clock.ElapsedMilliseconds)){Finish(0);return;}
                shownAt=ms;started=true;
                if(test)Console.WriteLine("start {0}ms {1}x{2} {3} {4} {5} {6} audio={7}",ms,Read("width"),Read("height"),Read("current-vo"),Read("hwdec-current"),Read("scale"),Read("sharpen"),Read("aid"));
                else{
                    var focus=Native.Foreground();if((focus!=target && focus!=Handle)||!Native.Usable(target)){Finish(0);return;}
                    Bounds=Native.GetBounds(target);Activate();if(Native.Foreground()==target)Native.Activate(Handle);
                    if(Native.Foreground()!=Handle){Finish(0);return;}
                    try{clip.MarkShown();}catch(IOException){}catch(UnauthorizedAccessException){}
                }
                if(mpv_set_property_string(ctx,"pause","no")<0){Finish(7);return;}
                if(test) Console.WriteLine("audio-codec="+Read("audio-codec-name")+" active="+Read("current-ao")+" mute="+Read("mute"));
            }
        }
        // Always drain queued readiness and EOF messages before testing timeouts.
        if(!started && ms>loadingDeadline){Finish(5);return;}
        if(started){
            ms-=shownAt;
            if(ms>21000){Finish(5);return;}
        }
        if(started&&!clip.IsRendered)meter.Update(ctx,ms,ClientSize,test);
        if(!test){
            if(!Native.Usable(target)){Finish(0);return;}
            var h=Native.Foreground();
            if(h!=Handle && h!=target){Finish(0);return;}
            if(!started)return;
            if(h==target && ms>1250){Finish(0);return;}
            var rect=Native.GetBounds(target);
            if(rect.Width<380||rect.Height<230){Finish(0);return;}
            if(Bounds!=rect){
                Bounds=rect;
            }
            bool down=GetAsyncKeyState(1)<0;
            if(!down)armed=true;
            if(h==Handle && ((down&&armed&&Bounds.Contains(Cursor.Position)) || GetAsyncKeyState(27)<0 || GetAsyncKeyState(32)<0 || GetAsyncKeyState(13)<0)){Finish(0);return;}
        }else if(started){
            if(ms>=next){
                using(var p=Process.GetCurrentProcess()){
                    Console.WriteLine("{0}ms pos={1} output={2}x{3} dropped={4}/{5} cpu={6:0}ms mem={7}MB",ms,Read("time-pos"),Read("osd-width"),Read("osd-height"),Read("frame-drop-count"),Read("decoder-frame-drop-count"),p.TotalProcessorTime.TotalMilliseconds,p.WorkingSet64/1048576);
                }
                next=ms+(ms<12500 ? 950 : 200);
            }
            if(skipTest && ms>=1400){Message m=new Message();ProcessCmdKey(ref m,Keys.Escape);}
        }
    }
}
