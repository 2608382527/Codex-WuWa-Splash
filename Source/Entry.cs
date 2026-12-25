using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

static class Native {
#if COMMUNITY
    public const string Profile="CodexWuWaSplash";
#else
    public const string Profile="CodexShorekeeper";
#endif
    [StructLayout(LayoutKind.Sequential)]struct Box{ public int left,top,right,bottom; }
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h,int cmd);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Box box);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h,int id,out Box box,int size);
    public static IntPtr Foreground(){return GetForegroundWindow();}
    public static bool Usable(IntPtr h){return h!=IntPtr.Zero && IsWindowVisible(h) && !IsIconic(h) && IsWindowEnabled(h);}
    public static void Activate(IntPtr h){SetForegroundWindow(h);}
    public static Rectangle GetBounds(IntPtr h){
        Box r;if(DwmGetWindowAttribute(h,9,out r,16)!=0&&!GetWindowRect(h,out r))return Rectangle.Empty;
        var rect=Rectangle.FromLTRB(r.left,r.top,r.right,r.bottom);
        var display=Screen.FromHandle(h).Bounds;
        return Rectangle.Intersect(display,rect);
    }
    public static IntPtr Find(){
        foreach(var proc in Process.GetProcessesByName("ChatGPT")){
            using(proc)try{
                var hwnd=proc.MainWindowHandle;
                if(hwnd!=IntPtr.Zero && IsWindowVisible(hwnd) &&
                   Path.GetFileName(Path.GetDirectoryName(Path.GetDirectoryName(proc.MainModule.FileName))).StartsWith("OpenAI.Codex_",StringComparison.OrdinalIgnoreCase))return hwnd;
            }catch{}
        }
        return IntPtr.Zero;
    }
    public static IntPtr Open(){
        var h=Find();
        if(h!=IntPtr.Zero){
            if(IsIconic(h))ShowWindowAsync(h,9);
            SetForegroundWindow(h);
        }else{
            Process.Start(new ProcessStartInfo {
                FileName=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe"),
                Arguments=@"shell:AppsFolder\OpenAI.Codex_2p2nqsd0c76g0!App",UseShellExecute=true});
        }
        var watch=Stopwatch.StartNew();
        while(watch.ElapsedMilliseconds<10500){
            if(h==IntPtr.Zero || !IsWindowVisible(h))h=Find();
            if(Usable(h)){
                if(h==Foreground()&&GetBounds(h).Width>=380)return h;
                if(watch.ElapsedMilliseconds<280)SetForegroundWindow(h);
            }
            Thread.Sleep(65);
        }
        return IntPtr.Zero;
    }
}
static class Program {
    [STAThread]public static int Main(string[] args){
        bool test=args.Length>0 && (args[0]=="--check"||args[0]=="--check-skip");
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
        bool first;
        using(var single=new Mutex(true,@"Local\Shorekeeper_Splash_Once_V3",out first)){
            if(!first)return 0;
            try{
                string state=test ? null : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),Native.Profile,"rotation.txt");
                string probe=test && args.Length>1 && args[1]!="tall" ? args[1] : null;
                var clip=new Rotation(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Media"),state,probe);
                if(clip.IsInteractive)return Fluff.Run(clip,test);
                var target=test?IntPtr.Zero:Native.Open();
                if(!test&&target==IntPtr.Zero)return 0;
                var rect=test?new Rectangle(-6100,0,2560,Array.IndexOf(args,"tall")>=0?1600:1440):Native.GetBounds(target);
                if(rect.Width<380||rect.Height<230)return 0;
                if(clip.IsWeb){
                    using(var w=new Opening(rect,clip,target,test,false,test&&args[0]=="--check-skip",null)){
                        Application.Run(w);return w.result;
                    }
                }
                using(var screen=new Player(rect,clip){target=target,test=test,skipTest=test&&args[0]=="--check-skip"}){
                    Application.Run(screen);return screen.result;
                }
            }catch(Exception ex){
                if(test)Console.WriteLine(ex);else try{Native.Open();}catch{}
                return 1;
            }finally{single.ReleaseMutex();}
        }
    }
}
