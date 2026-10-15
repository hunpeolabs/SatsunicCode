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
int songs=(int)num(d.get("songs")),length=(int)num(d.get("length")),cool=(int)num(d.get("cooldown"));long[] prev=new long[songs+1];prev[0]=1;long mod=1000000007L;for(int step=0;step<length;step++){long[] next=new long[songs+1];for(int used=0;used<=songs;used++){if(used<songs)next[used+1]=(next[used+1]+prev[used]*(songs-used))%mod;if(used>cool)next[used]=(next[used]+prev[used]*(used-cool))%mod;}prev=next;}return prev[songs];
    }
}
