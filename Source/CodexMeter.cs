using System;
using System.Text;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Globalization;

// Draw into the video output through libmpv. No extra windows and no client hooks.
sealed class CodexMeter {
    const string dll="libmpv-2.dll";
    [DllImport(dll)] static extern int mpv_command(IntPtr p,IntPtr[] args);
    [DllImport(dll)] static extern int mpv_get_property(IntPtr p,string name,int format,out double data);
    int progress=-1;
    long nextTick;
    bool disabled;
    double duration;
    Size size;
    static int Command(IntPtr p,params string[] values){
        var ptrs=new IntPtr[values.Length+1];
        try{
            for(int i=0;i<values.Length;i++){
                var b=Encoding.UTF8.GetBytes(values[i]+"\0");
                ptrs[i]=Marshal.AllocHGlobal(b.Length);Marshal.Copy(b,0,ptrs[i],b.Length);
            }
            return mpv_command(p,ptrs);
        }finally{foreach(var v in ptrs)if(v!=IntPtr.Zero)Marshal.FreeHGlobal(v);}
    }
    public void Clear(IntPtr p){
        if(progress>=0)Command(p,"osd-overlay","42","none","");
        duration=0;progress=-1;nextTick=0;
    }
    static string Ass(int x,int y,string options,string item){
        return @"{\an7\pos("+x+","+y+@")\bord0\shad0"+options+"}"+item+"\n";
    }
    public void Update(IntPtr p,long ms,Size viewport,bool trace){
        if(disabled||ms<nextTick||p==IntPtr.Zero||viewport.Height<1||viewport.Width<1)return;
        nextTick=ms+42;
        double pos;
        if(duration<=0&&(mpv_get_property(p,"duration",5,out duration)<0||duration<=0))return;
        if(mpv_get_property(p,"time-pos",5,out pos)<0||pos<0.16)return;
        int pct=Math.Min(100,(int)(pos*100/Math.Max(.2,duration-.13)));
        if(progress==pct&&size==viewport)return;
        bool first=progress<0;progress=pct;size=viewport;
        int w=Math.Max(640,Math.Min(1920,(int)Math.Round(1080.0*size.Width/size.Height)));
        int h=(int)Math.Round((double)w*size.Height/size.Width);
        int x=w-472,y=h-151;
        string plate=Ass(x,y,@"\p1\1c&H28170E&\1a&H80&","m 16 0 l 392 0 b 402 0 408 6 408 16 l 408 82 b 408 92 402 98 392 98 l 16 98 b 6 98 0 92 0 82 l 0 16 b 0 6 6 0 16 0");
        string icon=Ass(x+23,y+21,@"\p1\1c&HFFFFFF&","m 11 29 b -1 29 -3 16 5 12 b 6 1 21 -2 27 7 b 42 7 43 29 27 29 l 11 29 m 11 26 l 27 26 b 39 26 38 9 26 10 b 19 1 9 4 8 14 b 1 18 3 26 11 26 m 12 13 l 14 11 21 17 14 23 12 21 17 17 12 13 m 22 20 l 30 20 30 23 22 23");
        string title=Ass(x+69,y+11,@"\fnSegoe UI Semibold\fs46\1c&HFFFFFF&","Codex");
        string number=Ass(x+320,y+25,@"\fnConsolas\fs26\1c&HFFFFFF&",pct.ToString().PadLeft(3)+"%");
        string rail=Ass(x+25,y+68,@"\p1\1c&HFFFFFF&\1a&HA0&","m 0 0 l 358 0 358 5 0 5");
        int end=(358*pct+50)/100;
        string fill=Ass(x+25,y+68,@"\p1\1c&HFFEDD0&","m 0 0 l "+end+" 0 "+end+" 5 0 5");
        int ret=Command(p,"osd-overlay","42","ass-events",plate+icon+title+number+rail+fill,w.ToString(),h.ToString(),"4");
        if(ret<0)disabled=true;
        if(trace&&(first||pct==100||ret<0))Console.WriteLine("Codex OSD="+ret+" progress="+pct+"%");
    }
}
