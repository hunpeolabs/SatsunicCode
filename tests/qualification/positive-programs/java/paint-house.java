import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[] prev={0,0,0};for(Object raw:list(d.get("costs"))){long[] row=arr(raw),next=new long[3];for(int c=0;c<3;c++)next[c]=row[c]+Math.min(prev[(c+1)%3],prev[(c+2)%3]);prev=next;}return Math.min(prev[0],Math.min(prev[1],prev[2]));
    }
}
