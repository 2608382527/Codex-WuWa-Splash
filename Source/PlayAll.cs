using System;
using System.Diagnostics;
using System.IO;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

sealed class Preview: Form {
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
    readonly CodexMeter meter=new CodexMeter();
    IntPtr ctx;
    int count,ended;
    long measure;string drops;
    bool stopping;
    string root;
    readonly string[] ids,labels;

    public Preview(string media,string onlyId){
        root=media;
        var files=new System.Collections.Generic.List<string>();
        var titles=new System.Collections.Generic.List<string>();
        var keys=new[]{"xinyuehu","intro","stareye"};
        var names=new[]{"心月狐","守岸人 · 扫描","爱弥斯 · 星瞳回眸"};
        for(int i=0;i<keys.Length;i++){
            if(onlyId!=null&&keys[i]!=onlyId)continue;
            if(!Rotation.Available(media,new[]{1,0,2}[i]))continue;
            string f=Path.Combine(media,keys[i]+".mp4");
            if(!File.Exists(f)||new FileInfo(f).Length==0)continue;
            if(i!=1&&!File.Exists(Path.ChangeExtension(f,"wav")))continue;
            files.Add(keys[i]);titles.Add(names[i]);
        }
        ids=files.ToArray();labels=titles.ToArray();
        Text="启动动画预览";
        AutoScaleMode=AutoScaleMode.None;
        StartPosition=FormStartPosition.Manual;FormBorderStyle=FormBorderStyle.None;
        ShowInTaskbar=true;BackColor=Color.FromArgb(2,8,18);
        var box=Screen.FromPoint(Cursor.Position).WorkingArea;
        int w=(int)(Math.Min(box.Width,box.Height*16.0/9)*0.92)/16*16;
        int h=w*9/16;
        Bounds=new Rectangle(box.Left+(box.Width-w)/2,box.Top+(box.Height-h)/2,w,h);
        TopMost=true;
        tick.Tick+=(s,e)=>{try{Poll();}catch(Exception err){Console.WriteLine(err);Close();}};
    }
    protected override bool ProcessCmdKey(ref Message m,Keys key){
        if(key==Keys.Escape){Console.WriteLine("cancel");Close();return true;}
        return base.ProcessCmdKey(ref m,key);
    }
    void LoadClip(){
        meter.Clear(ctx);
        string file=Path.Combine(root,ids[count]+".mp4");

        mpv_set_property_string(ctx,"sharpen",ids[count]=="intro"?"0.34":"0");
        Text=labels[count]+"    "+(count+1)+" / "+(ids.Length+1+Rotation.NewClips(root).Length+Rotation.Calendar(root).Length+Rotation.Festival(root).Length);
        var args=new IntPtr[]{Utf8("loadfile"),Utf8(file),IntPtr.Zero};
        try{if(mpv_command(ctx,args)<0)throw new Exception("loadfile");}
        finally{Marshal.FreeHGlobal(args[0]);Marshal.FreeHGlobal(args[1]);}
    }
    protected override void OnShown(EventArgs e){
        base.OnShown(e);
        try{
            Activate();clock.Start();
            ctx=mpv_create();if(ctx==IntPtr.Zero)throw new Exception("mpv_create");
            Option("wid",unchecked((uint)Handle.ToInt64()).ToString());
            Option("config","no");Option("load-scripts","no");Option("ytdl","no");
            Option("audio","auto");Option("volume","87");Option("mute","no");
            Option("audio-file-auto","exact");Option("sub-auto","no");
            Option("loop-file","no");Option("idle","yes");Option("osc","no");Option("osd-level","0");
            Option("input-default-bindings","no");Option("input-vo-keyboard","no");Option("input-cursor","no");
            Option("vo","gpu");Option("gpu-api","d3d11");
            string card=Nvidia();if(card!=null)Option("d3d11-adapter",card);
            Option("hwdec","d3d11va,auto-safe");
            Option("scale","lanczos");Option("scale-blur","0.94");Option("scale-antiring","0.85");
            Option("cscale","bilinear");Option("dscale","bilinear");
            Option("keepaspect","yes");Option("background-color","#020812");
            if(mpv_initialize(ctx)<0)throw new Exception("mpv_initialize");
            Console.WriteLine("visible="+Visible+" area="+Bounds);
            LoadClip();tick.Start();
        }catch(Exception ex){Console.WriteLine(ex);Close();}
    }
    void Poll(){
        if(stopping)return;
        meter.Update(ctx,clock.ElapsedMilliseconds,ClientSize,false);
        if(clock.ElapsedMilliseconds>measure){
            measure=clock.ElapsedMilliseconds+200;
            drops=Read("frame-drop-count")+"/"+Read("decoder-frame-drop-count");
        }
        if(GetAsyncKeyState(27)<0||clock.ElapsedMilliseconds>150000){Console.WriteLine("stopped");Close();return;}
        for(int j=0;j<20;j++){
            IntPtr ev=mpv_wait_event(ctx,0);
            int type=Marshal.ReadInt32(ev);
            if(type==0)break;
            if(type==21){
                Console.WriteLine("{0} {1}ms {2}x{3} audio={4} ao={5} mute={6} volume={7} visible={8}",ids[count],clock.ElapsedMilliseconds,Read("width"),Read("height"),Read("audio-codec-name"),Read("current-ao"),Read("mute"),Read("volume"),Visible);
            }
            if(type==1){Close();return;}
            if(type==7){
                int reason=Marshal.ReadInt32(Marshal.ReadIntPtr(ev,16));
                Console.WriteLine("End "+ids[count]+" drops="+drops+" reason="+reason+" ms="+clock.ElapsedMilliseconds);
                if(reason==0)ended++;
                if(++count==ids.Length){Close();return;}
                LoadClip();return;
            }
        }
    }
    protected override void OnFormClosed(FormClosedEventArgs e){
        stopping=true;tick.Stop();tick.Dispose();
        if(ctx!=IntPtr.Zero){mpv_terminate_destroy(ctx);ctx=IntPtr.Zero;}
        Console.WriteLine("Complete="+ended);
        base.OnFormClosed(e);
    }
    [STAThread] public static void Main(string[] args){
        Application.EnableVisualStyles();
        string media=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Media");
        int pick=Array.IndexOf(args,"--one");
        string one=pick>=0&&pick+1<args.Length?args[pick+1]:null;
        using(var p=new Preview(media,one)){
            bool check=Array.IndexOf(args,"--check-new")>=0;
            bool six=Array.IndexOf(args,"--six")>=0;
            bool festival=Array.IndexOf(args,"--festival")>=0;
            bool calendar=Array.IndexOf(args,"--calendar")>=0;
            bool additions=Array.IndexOf(args,"--additions")>=0;
            int single=Array.IndexOf(args,"--one");
            bool demo=Array.IndexOf(args,"--demo")>=0;
            bool ink=Array.IndexOf(args,"--ink")>=0;
            bool only=demo||ink||six||check||festival||calendar||additions||single>=0||Array.IndexOf(args,"--new")>=0;
            var box=p.Bounds;
            if((!only||one!=null)&&p.ids.Length!=0){
            Application.Run(p);
            if(p.ended!=p.ids.Length||one!=null)return;
            }
            var queue=six?Rotation.SelectClips(media,new int[]{4,5,6,7,8,10}):Rotation.NewClips(media);
            var extra=new System.Collections.Generic.List<string>(Rotation.Festival(media));
            extra.AddRange(Rotation.Calendar(media));
            if(one=="fluff"&&Rotation.Available(media,3))queue=new string[0];
            else if(single>=0){
                if(single+1>=args.Length || (!extra.Contains(args[single+1])&&Array.IndexOf(Rotation.NewClips(media),args[single+1])<0))return;
                queue=new[]{args[single+1]};
            }else if(demo)queue=new[]{"demo"};
            else if(ink)queue=Rotation.Ink(media);
            else if(calendar)queue=Rotation.Calendar(media);
            else if(festival)queue=Rotation.Festival(media);
            else if(additions)queue=extra.ToArray();
            else if(!only){extra.InsertRange(0,queue);queue=extra.ToArray();}
            if(!only&&queue.Length==0&&p.ids.Length==0&&!Rotation.Available(media,3))queue=new[]{"demo"};
            if(queue.Length>0){
                using(var view=new Opening(box,null,IntPtr.Zero,check,!check,false,queue)){
                    Application.Run(view);if(check)Environment.ExitCode=view.result;if(view.result==2||view.result==9)return;
                }
            }
            if((!only||one=="fluff")&&Rotation.Available(media,3)){
                string dir=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"FlyingFluff","Application");
                using(var f=Process.Start(new ProcessStartInfo(Path.Combine(dir,"FlyingFluff.exe"),"--preview"){WorkingDirectory=dir,UseShellExecute=false})){
                    Console.WriteLine("Interactive preview pid="+f.Id);
                }
            }
        }
    }
}
