using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

static class Fluff {
    [StructLayout(LayoutKind.Sequential)]
    internal struct Placement {
        public int size,flags,show,minX,minY,maxX,maxY,left,top,right,bottom;
    }
    [DllImport("user32.dll")] static extern bool GetWindowPlacement(IntPtr hwnd,ref Placement placement);
    [DllImport("user32.dll")] static extern bool SetWindowPlacement(IntPtr hwnd,ref Placement placement);
    static string Journal {
        get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "WutheringStartupSeriesPublic","FlyingFluffInteractive","last-handoff.json"); }
    }
    static void Restore(IntPtr window, Placement before, DateTime prior) {
        // The published bridge temporarily gives the client the splash's frame.
        if(window==IntPtr.Zero || File.GetLastWriteTimeUtc(Journal)<=prior || window!=Native.Find())return;
        if(!Native.Usable(window))return;
        if(before.show==2)before.show=(before.flags&2)!=0?3:1;
        if(before.show!=1 && before.show!=3)return;
        before.flags=0;
        SetWindowPlacement(window,ref before);
    }
    public static int Run(Rotation clip,bool probe) {
        var start=new ProcessStartInfo(clip.FileName){
            WorkingDirectory=Path.GetDirectoryName(clip.FileName),UseShellExecute=false
        };
        var before=new Placement{size=Marshal.SizeOf(typeof(Placement))};
        var target=probe?IntPtr.Zero:Native.Find();
        if(target!=IntPtr.Zero && !GetWindowPlacement(target,ref before))target=IntPtr.Zero;
        DateTime prior=File.GetLastWriteTimeUtc(Journal);
        if(probe) {
            start.Arguments="--test --preview --offscreen-test --mute-audio";
            start.EnvironmentVariables["WUTHERING_STARTUP_TEST_PROFILE"]=Path.Combine(Path.GetTempPath(),"FlyingFluffQA");
            start.WindowStyle=ProcessWindowStyle.Hidden;
        }
        using(var proc=Process.Start(start)){
            if(proc==null)throw new IOException("Cannot launch FlyingFluff");
            var timer=Stopwatch.StartNew();
            bool visible=false;
            while(timer.ElapsedMilliseconds<12000 && !proc.HasExited){
                proc.Refresh();
                if(proc.MainWindowHandle!=IntPtr.Zero && Native.Usable(proc.MainWindowHandle)){
                    visible=true;break;
                }
                Thread.Sleep(80);
            }
            if(probe) {
                Thread.Sleep(1000);
                proc.Refresh();
                bool ok=visible && !proc.HasExited && proc.Responding;
                Console.WriteLine("interactive test, window={0}, responsive={1}, elapsed={2}ms",visible,ok,timer.ElapsedMilliseconds);
                if(!proc.HasExited){proc.CloseMainWindow();if(!proc.WaitForExit(3200))proc.Kill();}
                return ok?0:8;
            }
            if(!visible){
                if(!proc.HasExited || proc.ExitCode!=0)Native.Open();
                return 0;
            }
            try{clip.MarkShown();}catch(IOException){}catch(UnauthorizedAccessException){}
            // No polling or window hooks during the interactive session.
            proc.WaitForExit();
            if(proc.ExitCode!=0){Native.Open();return 0;}
            try{Restore(target,before,prior);}catch{}
            return 0;
        }
    }
}
